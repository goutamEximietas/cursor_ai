'use strict';

module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    await queryInterface.addColumn('Users', 'isEmailNotificationRequired', {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    });
  },
  down: async (queryInterface: any, Sequelize: any) => {
    await queryInterface.removeColumn('Users', 'isEmailNotificationRequired');
  },
};
