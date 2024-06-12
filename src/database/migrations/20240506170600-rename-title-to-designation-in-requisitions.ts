'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface:any, Sequelize:any) {
        // Rename title column to designation in Requisitions
        await queryInterface.renameColumn('Requisitions', 'title', 'designation');
      },

  async down (queryInterface:any, Sequelize:any) {
      // Revert the column rename to title in Requisitions
      await queryInterface.renameColumn('Requisitions', 'designation', 'title');
  }
};

