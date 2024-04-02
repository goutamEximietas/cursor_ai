'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('Requisitions', 'domain_1', {
      type: Sequelize.STRING,
      allowNull: true, // or false depending on your requirements
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn('Requisitions', 'domain_1');
  }
};
